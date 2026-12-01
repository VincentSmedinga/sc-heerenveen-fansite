import type { ReactNode } from 'react'

import { CardLink, Text } from '@fansite/design-system'

import { type MatchLink, showWords } from './cijfers-search'
import { cardLinkWords } from './match-search'

/**
 * The link at the bottom of a card of a theme page to the matches behind a figure, in the
 * search of matches, such as "Alle 7 wedstrijden thuis". It is an ordinary link, so it works
 * without JavaScript, and its words say where it goes and how many matches it finds.
 */
export function MatchSearchLink({ link, what }: { link: MatchLink | undefined; what: string }) {
  return link === undefined ? null : <CardLink href={link.href}>{cardLinkWords(link, what)}</CardLink>
}

/**
 * The text of a link in the header of a table row, which shows `shown` and tells a screen
 * reader where the link goes after it: "1–1" and "toon de 111 wedstrijden met 1–1".
 */
export const rowLinkText = (shown: ReactNode, link: MatchLink, what: string) => (
  <>
    {shown}
    <Text as="span" className="hf-visually-hidden">{`, ${showWords(link, what).toLowerCase()}`}</Text>
  </>
)
