import { type ComponentPropsWithoutRef, type CSSProperties, useId } from 'react'

import { classNames } from '../classNames'
import { attachIcon } from '../icon/attachIcon'
import { Icon } from '../icon/Icon'
import { Link } from '../link/Link'
import { RoundButton } from '../round-button/RoundButton'
import { HeaderRow } from './HeaderRow'
import { ShortcutsRow } from './ShortcutsRow'

export type PageAnnouncementProps = Omit<ComponentPropsWithoutRef<'section'>, 'aria-label'> & {
  /** The name of the landmark for a screen reader, such as "Mededeling". */
  label: string
}

/**
 * The areas of a page, as the rows of the grid, one string per row with a name for each column,
 * such as `'main side'`: the same name in two columns, or in two rows, is one area. `narrow` is
 * for a screen under 52rem, with one column, and `wide` for the screen from there on, with two
 * columns. The rows come in a fixed order: the link back (`back`, see Page.Back), the heading
 * (`head`), the toolbar (`toolbar`), the content and last the credit (`source`). A row of a
 * page without one of them is left out. From 52rem the heading stands in the first column and
 * the toolbar in the second, in one row: `'head toolbar'`; the link back has a row of its own
 * across the page.
 */
export type PageAreas = {
  /**
   * The index of the row of `wide` that takes the height that a tall area over several rows
   * needs, so the other rows stay as tall as their cells. Defaults to the last row. Give the
   * last row of an area that spans rows when rows after it have no part in it.
   */
  fill?: number | undefined
  /** The rows under 52rem, with one column, in the order of the source. */
  narrow: readonly string[]
  /** The rows from 52rem, with two columns. Use `.` for an empty place. */
  wide: readonly string[]
}

export type PageBackProps = ComponentPropsWithoutRef<'div'>

export type PageBodyProps = ComponentPropsWithoutRef<'div'>

export type PageCellProps = ComponentPropsWithoutRef<'div'> & {
  /**
   * The area of the grid of the Page.Main that the cell sits in, as it is named in its `areas`.
   * Without it the cell takes the next free place, which is only right in a Page.Main without
   * `areas`.
   */
  area?: string
  /**
   * The card in the cell is as tall as the row, so cards beside each other are equally tall.
   * For a cell with one card (issue 2926).
   */
  stretch?: boolean
}

export type PageColumnProps = ComponentPropsWithoutRef<'div'> & {
  /** The column it stands in from 52rem: `start` is the first, `end` the second. */
  side: 'end' | 'start'
}

/** How the page divides its width from 52rem, a set of tokens in layout.css. */
export type PageColumns = 'equal' | 'narrow-side' | 'side' | 'start-side' | 'wide-list' | 'wide-main'

export type PageColumnsProps = ComponentPropsWithoutRef<'div'> & {
  /** The area of the grid of the Page.Main that the columns sit in. */
  area: string
}

export type PageFooterProps = ComponentPropsWithoutRef<'footer'>

export type PageHeaderProps = ComponentPropsWithoutRef<'header'>

export type PageInvitationProps = Omit<ComponentPropsWithoutRef<'section'>, 'aria-label' | 'children'> & {
  /** Where the line goes, such as the form to tell the editors something. */
  href: string
  /** The name of the landmark for a screen reader, such as "Help mee". */
  label: string
  /** The text of the link: the whole line, which says where it goes on its own. */
  text: string
}

export type PageMainProps = ComponentPropsWithoutRef<'main'> & {
  /**
   * The areas of the page. With them the Page.Main is a grid of its own, as wide as the page,
   * and each cell names its area (see `area` of the Page.Cell). Without them the Page.Main is
   * one column, as wide as the content, and each child is a cell.
   */
  areas?: PageAreas
  /**
   * How the width is divided from 52rem, with `areas`. Defaults to `side`. From 52rem to 66rem
   * on a screen, `side` and `narrow-side` give two equal columns, like `equal`. `wide-list` is
   * for a list with a table of many columns and nothing beside it: it is `narrow-side`, but in
   * that range one column over the width of the page. `wide-main` is for a
   * main with something wide in it, such as a pitch: its two columns start at 66rem, and from
   * 52rem to there it is one column over the width of the page, with a paragraph in a card no
   * longer than text is elsewhere.
   */
  columns?: PageColumns
}

export type PageProps = ComponentPropsWithoutRef<'div'> & {
  /**
   * `acceptance` is for the test environment of the site, so it is told apart from the real one
   * at a glance: the Page.Header, the main menu with its bar of sub-pages and the strip behind
   * the status bar of a phone are red. `black` is the sober theme the site can have for a
   * while: the same parts are black.
   */
  appearance?: 'acceptance' | 'black' | 'default'
}

export type PageSectionProps = Omit<ComponentPropsWithoutRef<'section'>, 'aria-label' | 'aria-labelledby'> &
  ({ 'aria-label': string; 'aria-labelledby'?: never } | { 'aria-label'?: never; 'aria-labelledby': string }) & {
    /** The area of the grid of the Page.Main that the section sits in. */
    area: string
  }

export type PageShortcutsItem = {
  /** Where the link goes, such as `#stand` for a card on the page. */
  href: string
  /** The text of the link. It says where the link goes: for a card, the name of the card. */
  label: string
  /**
   * What a short label stands for, such as `Nederland` for `NL`. It is not shown: a screen
   * reader hears it after the label.
   */
  name?: string
}

export type PageShortcutsProps = Omit<
  ComponentPropsWithoutRef<'nav'>,
  'aria-label' | 'aria-labelledby' | 'children'
> & {
  /**
   * Shows the bar at every width and height of the window, so also where the cells of a page
   * stand side by side. Cells that stand next to each other are then marked together. For a
   * long list in columns, which is hard to go through on a wide screen too.
   */
  everyWidth?: boolean
  /** The links, in the order they are shown. At least two make a row. */
  items: readonly PageShortcutsItem[]
  /**
   * The label in front of the links. It is also the name of the navigation for screen readers,
   * so it says what the links are: "Op deze pagina:" for links to the cards of the page.
   */
  label: string
}

export type PageTitleProps = ComponentPropsWithoutRef<'div'> & {
  /**
   * Where what is beside the heading goes when it does not fit there: `end` (the default) keeps
   * it on the right under the heading, `start` puts it under the heading on the left, as a line
   * of text that belongs to the name, such as the line, country and year of birth of a player.
   */
  wrapped?: 'end' | 'start'
}

export type PageToolbarProps = ComponentPropsWithoutRef<'div'>

export type PageTopLinkProps = Omit<ComponentPropsWithoutRef<'a'>, 'aria-label' | 'children' | 'href'> & {
  /**
   * The name of the link for a screen reader, such as "Naar boven". There is no visible text,
   * so the name is what a visitor hears. It does not say "link", which the screen reader
   * adds itself.
   */
  label: string
}

/**
 * The top of the page, on the blue of the header: a `header` element, which is the page's
 * banner landmark. It holds the logo and, if the page has one, the ThemeButton. The main menu
 * is not in it: it is a Navigation with `appearance="header"` right after it, on the same
 * blue, so the two look like one band, and the menu is a navigation of its own and not part of
 * the banner. The row stays at the top of the window while the page scrolls, and from 52rem
 * the shield and the wordmark in it shrink. It scrolls away where it would cover more than a
 * fifth of the height of the window (see page.css).
 */
const Header = ({ className, ...props }: PageHeaderProps) => (
  <HeaderRow className={classNames('hf-page-header', className)} {...props} />
)

/**
 * A bar under the header with a label and a row of links, in a `nav` of its own, outside the
 * `main`, as wide as the page. It is for a narrow screen, where the cells of a page sit under
 * each other and a long one hides the next: the links jump to the cells. From the width where
 * the Page.Body has two columns the bar is gone, also for a screen reader (`display: none`),
 * unless the page asks for it at every width (`everyWidth`).
 * The label stays and the row scrolls sideways when it is too long, snapping to the start of a
 * link, with the last link cut off and a fade at the edge, so the reader sees there is more.
 * The bar sticks under the row of the header where that stays when the page scrolls, and
 * otherwise at the top of the window. On a very
 * narrow screen, or where the text is much larger, the row wraps instead, and the bar does not
 * stick.
 *
 * It holds a label and a list of links and is not bound to anchors, so it can serve other rows
 * of links as well. It comes between the main menu (the Navigation after the Page.Header) and
 * the Page.Body, so the reading order and the focus order are the page's: the menu, this bar,
 * then the content.
 *
 * The bar follows the page. The link to the heading that came past a line under the bar last
 * is the current place: it gets `aria-current="location"` and a red line, and the row scrolls
 * it to the start, never the page. Before the first heading there is no current link, and
 * without script there is none either. A link that points to no element is never the current
 * one. A link goes to `#id`, so an item that is not an anchor does not take part.
 *
 * With `everyWidth` the cards of a row stand side by side on a wide screen: the links to all
 * cards with their heading at the height of the current one get the red line, and one of them
 * carries `aria-current`, the one that was chosen or else the first.
 */
const Shortcuts = ({ className, everyWidth = false, items, label, ...props }: PageShortcutsProps) => {
  const labelId = useId()

  return (
    <nav
      {...props}
      aria-labelledby={labelId}
      className={classNames('hf-page-shortcuts', everyWidth && 'hf-page-shortcuts-every-width', className)}
    >
      <span className="hf-page-shortcuts-label" id={labelId}>
        {label}
      </span>
      <ShortcutsRow>
        <ul className="hf-page-shortcuts-list">
          {items.map((item) => (
            <li key={item.href}>
              <Link className="hf-page-shortcuts-link" href={item.href}>
                {item.label}
                {item.name !== undefined && (
                  <>
                    {' '}
                    <span className="hf-visually-hidden">{item.name}</span>
                  </>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </ShortcutsRow>
    </nav>
  )
}

const rowsToAreas = (rows: readonly string[]) => rows.map((row) => `"${row.trim()}"`).join(' ')

// The custom properties that page.css reads. One row of the wide grid, by default the last,
// takes the height that a tall main needs, so the other rows stay as tall as their cells.
const areaProperties = ({ fill, narrow, wide }: PageAreas, columns: PageColumns) =>
  ({
    '--hf-page-areas-narrow': rowsToAreas(narrow),
    '--hf-page-areas-wide': rowsToAreas(wide),
    '--hf-page-columns': `var(--hf-page-columns-${columns})`,
    '--hf-page-rows-wide': wide.map((_, row) => (row === (fill ?? wide.length - 1) ? '1fr' : 'auto')).join(' '),
  }) as CSSProperties

/**
 * The space of the page between the header and the footer: a `div` with the Page.Main in it. It
 * sets the space around the main and between the cells.
 */
const Body = ({ className, ...props }: PageBodyProps) => (
  <div className={classNames('hf-page-body', className)} {...props} />
)

/**
 * The `main` of the page, so every page has exactly one. Each of its children is a cell. With
 * `areas` it is the grid of the page, as wide as the page; without them it is one column.
 */
const Main = ({ areas, className, columns = 'side', style, ...props }: PageMainProps) => (
  <main
    className={classNames(
      'hf-page-main',
      areas !== undefined && 'hf-page-main-grid',
      areas !== undefined && columns === 'wide-list' && 'hf-page-columns-wide-list',
      areas !== undefined && columns === 'wide-main' && 'hf-page-columns-wide-main',
      className,
    )}
    style={areas === undefined ? style : { ...areaProperties(areas, columns), ...style }}
    {...props}
  />
)

/**
 * Puts what belongs together in one cell of a column, such as a heading with its introduction.
 * It has no margin to the outside, and nor does what is in it.
 */
const Cell = ({ area, className, stretch, style, ...props }: PageCellProps) => (
  <div
    className={classNames('hf-page-cell', stretch && 'hf-page-cell-stretch', className)}
    style={area === undefined ? style : { gridArea: area, ...style }}
    {...props}
  />
)

/**
 * Two columns of the same width that each stack their own cards, for a page whose order on a
 * phone takes turns between the columns, such as the current season on Wedstrijden. The order
 * in the code is the order on a phone and of the keyboard. From 52rem each Page.Column floats
 * to its side, so a card stands right under the card above it in its own column, however tall
 * the other column is; a column that is shorter leaves room under it. It only works inside a
 * Page.Main, so it is written as Page.Columns.
 */
const Columns = ({ area, className, style, ...props }: PageColumnsProps) => (
  <div className={classNames('hf-page-flow', className)} style={{ gridArea: area, ...style }} {...props} />
)

/**
 * A part of one column of Page.Columns. Its cards stand under each other. With an `aria-label`
 * it is a section, a landmark with that name.
 */
const Column = ({ className, side, ...props }: PageColumnProps) => {
  const Element = props['aria-label'] === undefined ? 'div' : 'section'

  return <Element className={classNames('hf-page-flow-item', `hf-page-flow-${side}`, className)} {...props} />
}

/**
 * A cell of a Page.Main with `areas` that is a section with a name, a landmark `region`: for
 * what stands beside the main content, such as a filter or the cards of a sidebar. It has a
 * name, which is `aria-labelledby` pointing to its heading, or `aria-label`. Cards that only
 * stand under each other go in one section, which is a grid with rows of its own, so a tall
 * card does not stretch the row of the main content beside it.
 */
const Section = ({ area, className, style, ...props }: PageSectionProps) => (
  <section className={classNames('hf-page-section', className)} style={{ gridArea: area, ...style }} {...props} />
)

/**
 * The link back of a page, such as "Spelers" on the page of a player, in the area `back` of a
 * Page.Main with `areas`. It stands on a line of its own above the heading, across the page,
 * and is the first thing in the source. The space under it is the medium step, so it sits close
 * to the heading, as the first line of a cell would.
 */
const Back = ({ className, style, ...props }: PageBackProps) => (
  <div className={classNames('hf-page-back', className)} style={{ gridArea: 'back', ...style }} {...props} />
)

/**
 * What steers the whole page: the choice of a season, a switch, and in the admin the filter and
 * the buttons to save. It sits in the area `toolbar` of a Page.Main with `areas`, and comes
 * after the heading in the source, so a screen reader and the Tab key meet the heading first.
 * Under 52rem it is a row under the heading. From there it depends on the areas of the page:
 * the public pages put it in the second column, in the row of the heading, level with the top
 * of the page name, and the controls wrap inside that column. The admin gives it a row of its
 * own across the page. It is a place with a width of its own, so a control can take a tighter
 * step when it does not fit. It does not stick. It is no landmark and has no role `toolbar`,
 * which promises arrow keys between its controls: each control in it has a name of its own. A
 * page without one has no row for it, so there is no empty space.
 */
const Toolbar = ({ className, style, ...props }: PageToolbarProps) => (
  <div className={classNames('hf-page-toolbar', className)} style={{ gridArea: 'toolbar', ...style }} {...props} />
)

/**
 * The title row of a page, for the heading cell of a Page.Main: the heading of the page and,
 * beside it, one control that belongs to the whole page, such as the SeasonPicker. The control
 * sits at the end of the row, on the right. Where the two do not fit side by side the control
 * goes under the heading and stays on the right, or, with `wrapped="start"`, on the left. A row
 * with the heading alone is the heading.
 */
const Title = ({ className, wrapped = 'end', ...props }: PageTitleProps) => (
  <div className={classNames('hf-page-title', wrapped === 'start' && 'hf-page-title-start', className)} {...props} />
)

/**
 * A bar as wide as the page under the menu, for a short paragraph to every visitor, in a
 * lighter tint of black than the black header. It comes after the menu and its bars of
 * sub-pages and before the Page.Body. It is a `section` with a name, a region, so it stands in
 * none of the other landmarks and still is in one. The text is in the column of the page. It
 * scrolls away with the page and is not on paper. It is no live region: it is part of the page
 * when the page loads.
 */
const Announcement = ({ children, className, label, ...props }: PageAnnouncementProps) => (
  <section {...props} aria-label={label} className={classNames('hf-page-announcement', 'hf-screen-only', className)}>
    <p>{children}</p>
  </section>
)

/**
 * One quiet line that invites the visitor to add something, between the Page.Body and the
 * Page.Footer: a link in sand, with an envelope behind its last word, at the start of the same
 * column as the cards. The whole line is the link. It is a `section` with a name, a region,
 * so it stands in none of the other landmarks and still is in one. It is not on paper. A page
 * that must not have it, such as an error page, puts an element with `data-hf-no-invitation`
 * in the Page.Body.
 */
const Invitation = ({ className, href, label, text, ...props }: PageInvitationProps) => (
  <section {...props} aria-label={label} className={classNames('hf-page-invitation', 'hf-screen-only', className)}>
    <p>
      {/* The envelope says that a form is behind the link, and stands where an arrow would:
          after the text. Link puts its envelope in front, for an address. */}
      <Link href={href}>{attachIcon(text, <Icon name="envelope" />, 'after')}</Link>
    </p>
  </section>
)

/**
 * The bottom of the page, on a band of its own that only its colour sets apart from the body: a
 * `footer` element, which is the page's contentinfo landmark. It holds two lines of text, a
 * Text each, and the links: beside the text on a wide screen, under it on a narrow one. If the
 * page has a Page.TopLink, it comes last. Links in it are the blue of links elsewhere. A line
 * with `hf-print-only` is only on paper, as wide as the footer.
 */
const Footer = ({ className, ...props }: PageFooterProps) => (
  <footer className={classNames('hf-page-footer', className)} {...props} />
)

/**
 * A round button in the Page.Footer that takes the visitor back to the top of the page: a link
 * to `#top`, the top of the document, so it works without script. It is a RoundButton on the
 * page, like the ThemeButton of the header, with an arrow pointing up, in the blue of the links
 * in the footer. The
 * `label` is its name, and there is no visible text.
 *
 * It is only there where it helps: when the page can scroll further than the height of the
 * window, that is when the page is more than twice as high as the window. Short pages, such as
 * an error page, never show it. A scroll-driven animation in top-link.css makes it
 * `visibility: hidden` until then, so a hidden link is not reached with Tab and not read out.
 * That needs no script. A browser that does not know scroll-driven animations always shows it.
 *
 * Put it last in the Page.Footer, after the links. A visitor who tabs to the end of a long page
 * then meets it after the other links, once it has appeared. The footer puts it on the right,
 * above the links on a narrow screen, so the order on the screen differs from the order of the
 * keyboard. The link is not part of a text, and a screen reader hears no more than "Naar
 * boven, link".
 */
const TopLink = ({ className, label, ...props }: PageTopLinkProps) => (
  <RoundButton {...props} className={classNames('hf-page-top-link', className)} href="#top" label={label}>
    <Icon name="arrow-up" />
  </RoundButton>
)

// The names in React's developer tools and in the code examples in Storybook.
Back.displayName = 'Page.Back'
Header.displayName = 'Page.Header'
Shortcuts.displayName = 'Page.Shortcuts'
Body.displayName = 'Page.Body'
Main.displayName = 'Page.Main'
Title.displayName = 'Page.Title'
Cell.displayName = 'Page.Cell'
Section.displayName = 'Page.Section'
Columns.displayName = 'Page.Columns'
Column.displayName = 'Page.Column'
Toolbar.displayName = 'Page.Toolbar'
Footer.displayName = 'Page.Footer'
TopLink.displayName = 'Page.TopLink'
Invitation.displayName = 'Page.Invitation'
Announcement.displayName = 'Page.Announcement'

/**
 * The page: as wide as the window. The backgrounds of the Page.Header and the Page.Footer run
 * from edge to edge, and what is in them and the Page.Body sit in a centred column of a maximum
 * width, with a margin on either side on a narrow screen. It holds a Page.Header, a Page.Body
 * and a Page.Footer, in that order, and between the first two the main menu, a Navigation with
 * `appearance="header"`, and a Page.Shortcuts, in that order, if the page has one. The
 * Page.Body holds a Page.Main, and in it the cells, some of them a Page.Cell or a Page.Section.
 * They only work inside a Page, so they are written as properties of it. Before them the page
 * has an empty `div` that is fixed to the top of the screen in the colour of the header, for
 * the status bar of a phone (see page.css).
 */
export const Page = ({ appearance = 'default', children, className, ...props }: PageProps) => (
  <div
    className={classNames(
      'hf-page',
      appearance === 'acceptance' && 'hf-page-acceptance',
      appearance === 'black' && 'hf-page-black',
      className,
    )}
    {...props}
  >
    <div aria-hidden="true" className="hf-page-top-edge" />
    {children}
  </div>
)

Page.Announcement = Announcement
Page.Back = Back
Page.Header = Header
Page.Shortcuts = Shortcuts
Page.Body = Body
Page.Main = Main
Page.Title = Title
Page.Cell = Cell
Page.Section = Section
Page.Columns = Columns
Page.Column = Column
Page.Toolbar = Toolbar
Page.Invitation = Invitation
Page.Footer = Footer
Page.TopLink = TopLink
