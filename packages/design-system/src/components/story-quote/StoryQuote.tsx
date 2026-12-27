import type { ComponentPropsWithoutRef, ReactNode } from 'react'

import { classNames } from '../classNames'
import { dotted } from '../dot-line/DotLine'
import { Text } from '../text/Text'

export type StoryQuoteProps = ComponentPropsWithoutRef<'blockquote'> & {
  /** The story as the fan wrote it: plain text. A link in it stays text. */
  children: string
  /**
   * What stands under it, such as the screen name and the date. Leave it out when a line above
   * the quote says that already, as in the admin.
   */
  source?: ReactNode
}

/**
 * A story of a fan, as a quote with the bar at the side and, when given, its source under it
 * (issue 2230).
 * It has no quotation marks and no link, unlike ForumQuote: the story is written on the site.
 * story-quote.css gives it its look.
 */
export const StoryQuote = ({ children, className, source, ...props }: StoryQuoteProps) => (
  <blockquote className={classNames('hf-story-quote', className)} {...props}>
    <Text>{children}</Text>
    {source === undefined ? null : (
      <footer>
        <Text appearance="meta">{typeof source === 'string' ? dotted(source) : source}</Text>
      </footer>
    )}
  </blockquote>
)
