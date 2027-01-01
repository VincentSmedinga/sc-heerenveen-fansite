import type { PageMainProps } from '@fansite/design-system'

type PageAreas = NonNullable<PageMainProps['areas']>

/**
 * The areas of a page of the admin with a heading and one block of content, and nothing beside
 * it. The content spans both columns on a wide screen, so the page is as wide as the other
 * pages. A page with a toolbar uses `toolbarAreas`, and a page with a block beside the content
 * has its own areas.
 */
export const adminAreas = {
  narrow: ['head', 'main'],
  wide: ['head head', 'main main'],
} as const satisfies PageAreas

/** The same, with the toolbar under the heading, for the filters and the buttons to save. */
export const toolbarAreas = {
  narrow: ['head', 'toolbar', 'main'],
  wide: ['head head', 'toolbar toolbar', 'main main'],
} as const satisfies PageAreas

/**
 * The areas of a page with a row of cards under the content, across the whole width, such as
 * the actions of a record under its form.
 */
export const rowAreas = {
  narrow: ['head', 'toolbar', 'main', 'row'],
  wide: ['head head', 'toolbar toolbar', 'main main', 'row row'],
} as const satisfies PageAreas

/** The style of a section that holds its cards side by side where there is room. */
export const rowStyle = { gridTemplateColumns: 'repeat(auto-fit, minmax(min(16rem, 100%), 1fr))' } as const

/** The areas of a page with a block beside the content, such as the spellings of Wikipedia. */
export const sideAreas = {
  narrow: ['head', 'toolbar', 'main', 'side'],
  wide: ['head head', 'toolbar toolbar', 'main side'],
} as const satisfies PageAreas

/** The same as `sideAreas` without a toolbar, such as the page of a fan (issue 2423). */
export const sideHeadedAreas = {
  narrow: ['head', 'main', 'side'],
  wide: ['head head', 'main side'],
} as const satisfies PageAreas

/**
 * The areas of the start of the admin for an editor: the cards Te doen, Gisteren and Gegevens
 * under each other.
 */
export const homeAreas = {
  narrow: ['head', 'todo', 'yesterday', 'data'],
  wide: ['head head', 'todo todo', 'yesterday yesterday', 'data data'],
} as const satisfies PageAreas

/** The same for the owner, with the card Site beside Te doen, or under it on a phone. */
export const ownerHomeAreas = {
  narrow: ['head', 'todo', 'site', 'yesterday', 'data'],
  wide: ['head head', 'todo site', 'yesterday yesterday', 'data data'],
} as const satisfies PageAreas

/**
 * The areas of the quality of the persons (issue 2415): the other lists come before the table
 * on a phone and stand in the second column on a wide screen.
 */
export const listsAreas = {
  narrow: ['head', 'lists', 'main'],
  wide: ['head head', 'main lists'],
} as const satisfies PageAreas

/**
 * The areas of Voetbal › Gegevens (issue 3061): two cards side by side where there is room, and
 * the table of the seasons under them over the whole width.
 */
export const dataAreas = {
  narrow: ['head', 'lists', 'week', 'main'],
  wide: ['head head', 'lists week', 'main main'],
} as const satisfies PageAreas

/**
 * The areas of Site › Stand (issue 3063): under the head two columns of cards, Import and
 * Versie beside Server and Snelheid (issue 3065).
 */
export const standAreas = {
  narrow: ['head', 'cards'],
  wide: ['head head', 'cards cards'],
} as const satisfies PageAreas

/**
 * The areas of Site › Bezoek (issue 3066): the visitors per day over the whole width, and under
 * them the most viewed pages beside the fans.
 */
export const visitsAreas = {
  narrow: ['head', 'days', 'pages', 'fans'],
  wide: ['head head', 'days days', 'pages fans'],
} as const satisfies PageAreas

/**
 * The areas of a page that is one block in the first column, without a heading of its own over
 * the page: the login pages and the previews of an article. The block is as wide as the main
 * column of the other pages.
 */
export const singleAreas = {
  narrow: ['main'],
  wide: ['main .'],
} as const satisfies PageAreas

/**
 * The same with the heading over the page: one column as wide as the main column of the other
 * pages, under a head that spans both columns.
 */
export const singleHeadedAreas = {
  narrow: ['head', 'main'],
  wide: ['head head', 'main .'],
} as const satisfies PageAreas

/**
 * The areas of a short list with a toolbar, such as the clubs (issue 2422): the card with the
 * other lists comes before the list on a phone and stands in the second column on a wide
 * screen.
 */
export const shortListAreas = {
  narrow: ['head', 'toolbar', 'lists', 'main'],
  wide: ['head head', 'toolbar toolbar', 'main lists'],
} as const satisfies PageAreas
