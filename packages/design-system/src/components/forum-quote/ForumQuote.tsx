import type { ComponentPropsWithoutRef } from 'react'

import { classNames } from '../classNames'
import { Link } from '../link/Link'
import { Text } from '../text/Text'

export type ForumQuoteProps = {
  /**
   * The text of the post as it was entered, without quotation marks: the component puts them
   * round it. A piece that was left out stays as `[…]`.
   */
  children: string
  /** The address of the post on the forum. The link opens in the same tab. */
  href: string
  /** The screen name of the member, as plain text: no link to a profile and no avatar. */
  screenName: string
} & Omit<ComponentPropsWithoutRef<'blockquote'>, 'children' | 'cite'>

/**
 * A quote of a post of our own forum with its source: the text between quotation marks, and
 * under it the screen name of the member and the link to the post. The element is a
 * `blockquote` whose `cite` is the address of the post, and the source stands in its `footer`.
 * The link says whose post it is ("Naar het bericht van Zuidtribune"), so a row of quotes has
 * no links that sound alike. There is no avatar and no link to a profile, and nothing loads
 * from the forum. The text is shown as text: markup in it stays text, and a line break that the
 * editor entered stays a line break. forum-quote.css also lets a long word break.
 */
export const ForumQuote = ({ children, className, href, screenName, ...props }: ForumQuoteProps) => (
  <blockquote {...props} cite={href} className={classNames('hf-forum-quote', className)}>
    <Text className="hf-forum-quote-text">{`‘${children}’`}</Text>
    <footer className="hf-forum-quote-source">
      <span className="hf-forum-quote-name">{screenName}</span>{' '}
      <Link aria-label={`Naar het bericht van ${screenName}`} href={href} icon="external-link">
        Naar het bericht
      </Link>
    </footer>
  </blockquote>
)
