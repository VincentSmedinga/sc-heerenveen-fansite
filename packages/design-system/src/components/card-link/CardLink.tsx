import type { ComponentPropsWithoutRef } from 'react'

import { attachIcon } from '../icon/attachIcon'
import { Icon } from '../icon/Icon'
import { Text } from '../text/Text'

export type CardLinkProps = Omit<ComponentPropsWithoutRef<'a'>, 'children'> & {
  /** What the link says. It ends with text, so the icon can stay with its last word. */
  children: string
  /**
   * Where the link goes. An address on our own site is a path; a full `http(s)://` address
   * leaves the site.
   */
  href: string
  /**
   * `arrow-left` makes it a link back: the arrow stands in front of the text, as it does for a
   * `Link`. Without it the link chooses its own icon by where it goes.
   */
  icon?: 'arrow-left'
}

/** Whether an address leaves the site: a full `http://` or `https://` address. */
export const leavesTheSite = (href: string): boolean => /^https?:\/\//i.test(href)

/** Whether an address on our own site is a search: its path ends in `/zoeken`. */
const opensASearch = (href: string): boolean => (href.split(/[?#]/u)[0] ?? '').endsWith('/zoeken')

/** The icon of a card link, by where it goes. */
const iconOf = (href: string) => (leavesTheSite(href) ? 'external-link' : opensASearch(href) ? 'search' : 'arrow-right')

/**
 * The link on a line of its own at the bottom of a card (or of a block in a card). It chooses
 * its icon itself, so no card can forget it: `arrow-right` for a link to more or to all of
 * something, `search` for a link to a search of the site (a path that ends in `/zoeken`) and
 * `external-link` for a link that leaves the site, or `arrow-left` in front of the text for a
 * link back (`icon="arrow-left"`). The icon is decoration, hidden
 * from assistive technology; a link that leaves the site says so in hidden text behind its
 * name. A link in a sentence and a link in the navigation are not card links: they stay a
 * `Link`. The link of a call to action goes in a `Card.Strip` at the foot of the card,
 * except in the admin (Beheer), where it stays a card link on its own.
 */
export const CardLink = ({ 'aria-label': label, children, href, icon, ...props }: CardLinkProps) => {
  const external = leavesTheSite(href)
  // A label replaces the name the text gives, so a link that leaves the site says so in the
  // label too.
  const name = label !== undefined && external ? `${label} (externe site)` : label

  return (
    <Text>
      <a aria-label={name} href={href} {...props}>
        {icon === 'arrow-left'
          ? attachIcon(children, <Icon name="arrow-left" />, 'before')
          : attachIcon(children, <Icon name={iconOf(href)} />, 'after')}
        {external ? (
          <>
            {' '}
            <span className="hf-visually-hidden">(externe site)</span>
          </>
        ) : null}
      </a>
    </Text>
  )
}
