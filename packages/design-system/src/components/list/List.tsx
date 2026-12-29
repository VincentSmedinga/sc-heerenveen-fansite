import type { ComponentPropsWithoutRef } from 'react'

import { classNames } from '../classNames'

/** The elements a List can be. */
export const listElements = ['ul', 'ol'] as const

export type ListElement = (typeof listElements)[number]

export type ListItemProps = ComponentPropsWithoutRef<'li'>

export type ListProps =
  | (ComponentPropsWithoutRef<'ol'> &
      LooseProps & {
        as: 'ol'
      })
  | (ComponentPropsWithoutRef<'ul'> &
      LooseProps & {
        /** `ul` for a bulleted list, `ol` for a numbered one. */
        as?: 'ul'
      })

type LooseProps = {
  /**
   * The items side by side, three at most, where each has the room of a short text, and under
   * each other where the list is narrow. The order in the code stays the order of reading. Use
   * it for a few items of running text, such as stories. Give it `plain` and `role="list"`.
   * With `short` the items are short, such as a match of one player: two stand side by side on
   * a phone already, and one under the other with large text.
   * With `three` there are three side by side or one under another, never two: from a width of
   * a wide card (about 32rem). For three texts that belong together, such as the stories.
   */
  across?: 'short' | 'three' | boolean
  /**
   * The items in two columns, one after the other with CSS multi-column: the first half down
   * the first column, then the rest down the second. The order in the code stays the order of
   * reading, for a screen reader and a keyboard. Use it for short items, such as a name and a
   * number.
   */
  columns?: boolean
  /**
   * A thin line above each item and a little space around it, without markers or indent: for
   * rows of short data that the eye goes down, such as matches with their score. row-lines.css
   * draws the lines. The list has no markers, so give it `role="list"`, as with `plain`.
   */
  lines?: boolean
  /**
   * A loose list, as Markdown calls it: there is space between the items, with or
   * without a paragraph in them.
   */
  loose?: boolean
  /**
   * No line above the first item, and no space there, for a list of rows with lines (such as
   * news items) that stands at the top of its card, where the card already shows where it
   * starts.
   */
  openTop?: boolean
  /**
   * A list without markers and without the indent, for a few short lines that must fit the
   * width of a phone, such as facts in a card. The list has no markers, so give it
   * `role="list"`: some screen readers then no longer announce it as a list.
   */
  plain?: boolean
}

/**
 * An item of a List: an `li` element. It only works inside a List, so it is written as
 * List.Item.
 */
const Item = (props: ListItemProps) => <li {...props} />

// The name in React's developer tools and in the code examples in Storybook.
Item.displayName = 'List.Item'

/** A list of List.Item elements, bulleted or numbered. list.css gives it its look. */
export const List = (props: ListProps) => {
  if (props.as === 'ol') {
    const { across, as: Element, className, columns, lines, loose, openTop, plain, ...rest } = props

    return (
      <Element
        className={classNames(
          across && 'hf-list-across',
          across === 'short' && 'hf-list-across-short',
          across === 'three' && 'hf-list-across-three',
          loose && 'hf-list-loose',
          plain && 'hf-list-plain',
          columns && 'hf-list-columns',
          lines && 'hf-list-lines',
          openTop && 'hf-list-open-top',
          className,
        )}
        {...rest}
      />
    )
  }

  const { across, as: Element = 'ul', className, columns, lines, loose, openTop, plain, ...rest } = props

  return (
    <Element
      className={classNames(
        across && 'hf-list-across',
        across === 'short' && 'hf-list-across-short',
        across === 'three' && 'hf-list-across-three',
        loose && 'hf-list-loose',
        plain && 'hf-list-plain',
        columns && 'hf-list-columns',
        lines && 'hf-list-lines',
        openTop && 'hf-list-open-top',
        className,
      )}
      {...rest}
    />
  )
}

List.Item = Item
