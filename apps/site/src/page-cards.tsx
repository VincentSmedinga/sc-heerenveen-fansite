import type { ReactElement, ReactNode } from 'react'

import { Page } from '@fansite/design-system'
import { notFound } from 'next/navigation'
import { Fragment } from 'react'

/**
 * The cards of a page, as one list that the page and its bar "Op deze pagina:" both read, so
 * a card that is not there has no link. `id` is the anchor on the heading of the card and
 * `label` the name of its link in the bar.
 */
export type PageCard = { id: string; label: string; node: ReactNode }

/** What the bar needs of a card: a page that draws its cards itself gives no more than this. */
export type PageCardLink = Pick<PageCard, 'id' | 'label'>

/** A page with this many cards or more has the bar (#2489). */
export const cardsForShortcuts = 5

/**
 * A card for the list, or `undefined` when there is none. A card component that has nothing to
 * show returns `null`, so call it as a function, `MatchWinnersCard({ … })`, and not as an
 * element: then its own rule says whether the card is there.
 */
export function pageCard(id: string, label: string, node: ReactNode): PageCard | undefined {
  return node === null || node === undefined || node === false ? undefined : { id, label, node }
}

/** The cards that are there, in the order given, which is the order on a phone. */
export const pageCards = (...cards: readonly (false | PageCard | undefined)[]): PageCard[] =>
  cards.filter((card) => card !== undefined && card !== false)

/** The cards as the children of a column. */
export const cardNodes = (cards: readonly PageCard[]) =>
  cards.map(({ id, node }) => <Fragment key={id}>{node}</Fragment>)

/**
 * What a page reads and draws: its cards and the page itself, or `undefined` when the page is
 * "niet gevonden". The function that returns it is wrapped in `cache`, so the page and the slot
 * of the bar read it once per request.
 */
export type PageContent = undefined | { cards: readonly PageCardLink[]; page: ReactElement }

/**
 * The bar "Op deze pagina:" of a page with these cards, or nothing with too few of them. It
 * reads its links once, so the key makes a new list of cards a new bar.
 */
export function cardShortcuts(cards: readonly PageCardLink[]) {
  return cards.length < cardsForShortcuts ? null : (
    <Page.Shortcuts
      items={cards.map(({ id, label }) => ({ href: `#${id}`, label }))}
      key={cards.map((card) => card.id).join()}
      label="Op deze pagina:"
    />
  )
}

/** The content of a page without cards, such as the error page or a page with only a notice. */
export const withoutCards = (page: ReactElement): PageContent => ({ cards: [], page })

/** The page of the content, or "niet gevonden". */
export function contentPage(content: PageContent) {
  if (content === undefined) {
    notFound()
  }

  return content.page
}

/**
 * The bar of a page from the content it reads, or nothing when the page is "niet gevonden" or
 * can't read its data: the error page has no cards to jump to, and the page logs the error.
 */
export async function contentShortcuts(read: () => Promise<PageContent>) {
  try {
    const content = await read()

    return content === undefined ? null : cardShortcuts(content.cards)
  } catch {
    return null
  }
}
