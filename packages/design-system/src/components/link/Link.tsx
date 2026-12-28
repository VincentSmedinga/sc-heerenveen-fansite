import type { ComponentPropsWithoutRef } from 'react'

import { classNames } from '../classNames'
import { attachIcon } from '../icon/attachIcon'
import { Icon } from '../icon/Icon'

/**
 * The icons a Link can have, and where each stands: behind the text, because it points forward,
 * to where the link goes. The exceptions stand in front: the arrow to the left, which points
 * back, the arrow up, which leads to the whole the page is part of, the envelope, which says
 * what the link does (open a mail) and not where it goes, and the plus, which says that the
 * link makes something new.
 */
export const linkIcons = {
  'arrow-left': 'before',
  'arrow-right': 'after',
  'arrow-up': 'before',
  envelope: 'before',
  'external-link': 'after',
  'person-plus': 'after',
  plus: 'before',
} as const

export type LinkIcon = keyof typeof linkIcons

export type LinkProps = ComponentPropsWithoutRef<'a'> & {
  /** Where the link goes. A link without a destination is not a link, so it is required. */
  href: string
  /**
   * An icon beside the text. `arrow-right` is for a link to more or to all of something,
   * `external-link` for a link that leaves the site or opens a new window, `arrow-left` for the
   * way back, `arrow-up` for the way to the whole that the page is part of, `person-plus` for
   * the way to make an account, `plus` for the way to something new and `envelope` for a link
   * that opens a mail (`mailto:`). The link is named by its text alone: the icon is hidden from
   * assistive technology. End the content of the link with text, so the icon can stay with its
   * last word.
   */
  icon?: LinkIcon
}

// A text that is an address: of a website, such as www.example.nl, or an e-mail address.
const address = /^\s*(?:(?:[a-z][a-z\d+.-]*:\/\/|www\.)\S+|[^\s@]+@[^\s@]+\.[^\s@]+)\s*$/i

// A link that opens a mail: link.css finds it by its href, so it needs no class.
const mail = /^\s*mailto:/i

/**
 * A link, underlined as link.css makes it. Its text says where it goes, also on its own. A link
 * whose text is an address gets the class hf-link-address, so it never gets a hyphen; a mailto
 * link doesn't need it.
 */
export const Link = ({ children, icon, ...props }: LinkProps) => (
  <a
    // className stays in props, so a class that is given keeps its place among the attributes.
    {...props}
    className={classNames(
      typeof children === 'string' && address.test(children) && !mail.test(props.href ?? '') && 'hf-link-address',
      props.className,
    )}
  >
    {icon === undefined
      ? children
      : // An address is one long word that has to be able to break on a narrow screen (see link.css), so
        // the envelope only keeps its first letter.
        attachIcon(children, <Icon name={icon} />, linkIcons[icon], icon === 'envelope' ? 'letter' : 'word')}
  </a>
)
