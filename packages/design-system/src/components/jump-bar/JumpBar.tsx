import type { ComponentPropsWithoutRef } from 'react'

import { formatNumber } from '../../number'
import { classNames } from '../classNames'
import { Link } from '../link/Link'

export type JumpBarItem = {
  /**
   * How many errors the part has. With one or more, "(1 fout)" or "(2 fouten)" follows the
   * label, as part of the name of the link.
   */
  errors?: number
  /** Where the link goes, such as `#doelpunten`: a part of the same page. */
  href: string
  /** The text of the link: the name of the part, such as "Doelpunten". */
  label: string
}

export type JumpBarProps = Omit<ComponentPropsWithoutRef<'nav'>, 'aria-label' | 'aria-labelledby' | 'children'> & {
  /** The links, in the order of the parts on the page. */
  items: readonly JumpBarItem[]
  /** The name of the navigation for a screen reader, such as "Onderdelen van het formulier". */
  label: string
}

/**
 * A row of links to the parts of one long page, such as a form, in a `nav` with a name, with a
 * line above and under it. On a wide and high screen it sticks under the row of the header
 * that stays while the page scrolls, or at the top of the window where that row doesn't
 * stay, and what comes after it in the same container keeps
 * clear of it when it gets the
 * focus or is the target of a link (`scroll-margin`). It sticks as far as the end of its
 * container, so put it in the container of the parts it links to. It works without
 * JavaScript. jump-bar.css gives it its look.
 */
export const JumpBar = ({ className, items, label, ...props }: JumpBarProps) => (
  <nav {...props} aria-label={label} className={classNames('hf-jump-bar', className)}>
    <ul className="hf-jump-bar-list">
      {items.map(({ errors = 0, href, label: text }) => (
        <li key={href}>
          <Link className="hf-jump-bar-link" href={href}>
            {text}
            {errors > 0 ? (
              <>
                {' '}
                <span className="hf-jump-bar-errors">
                  ({formatNumber(errors)} {errors === 1 ? 'fout' : 'fouten'})
                </span>
              </>
            ) : null}
          </Link>
        </li>
      ))}
    </ul>
  </nav>
)
