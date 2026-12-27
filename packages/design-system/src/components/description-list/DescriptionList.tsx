import type { ComponentPropsWithoutRef, ReactNode } from 'react'

import { classNames } from '../classNames'

export type DescriptionListItemProps = Omit<ComponentPropsWithoutRef<'div'>, 'children'> & {
  /** The description: plain text or content in a line, such as a `Time`. */
  children: ReactNode
  /**
   * Whether the description says that there is nothing to show, such as `Nog geen`. It is
   * then in the quiet colour, so it does not look like a fact.
   */
  empty?: boolean
  /** What the description is about, such as `Stadion`. */
  term: ReactNode
}

export type DescriptionListProps = ComponentPropsWithoutRef<'dl'> & {
  /**
   * With `stacked`: the term on the left and the description on the right of the same row,
   * for short terms and short values such as a figure. A description that does not fit beside
   * its term goes under it.
   */
  aligned?: boolean
  /**
   * Without `stacked`: narrower columns, for a few short terms with short values, such as two
   * figures. They then stand next to each other also in a card on a phone.
   */
  short?: boolean
  /**
   * Puts the pairs under each other. Without `aligned` each pair is a part of its own: a line
   * above it, which in a card runs to the edges, the term in small capitals and the
   * description under it. Without `stacked` the pairs stand next to each other as far as
   * they fit.
   */
  stacked?: boolean
}

/**
 * One pair of a DescriptionList: a `dt` with the term and a `dd` with the description, in a
 * `div` that keeps the two together. It only works inside a DescriptionList, so it is written
 * as DescriptionList.Item.
 */
const Item = ({ children, empty = false, term, ...props }: DescriptionListItemProps) => (
  <div {...props}>
    <dt className="hf-meta">{term}</dt>
    <dd className={empty ? 'hf-description-list-empty' : undefined}>{children}</dd>
  </div>
)

// The name in React's developer tools and in the code examples in Storybook.
Item.displayName = 'DescriptionList.Item'

export type DescriptionListRecordProps = Omit<ComponentPropsWithoutRef<'div'>, 'children'> & {
  /** The figure as it is shown, such as `31` or `1’`. */
  figure: string
  /** What a screen reader hears in place of the figure, such as `minuut 1` for `1’`. */
  figureSpoken?: string
  holders: readonly RecordHolder[]
  /** The name of the record, such as `Meeste doelpunten in één wedstrijd`. */
  term: ReactNode
  /** What the figure counts, such as `doelpunten`. */
  word?: string
}

/** One of those who hold a record: the name, and quiet words under it that say when. */
export type RecordHolder = {
  /**
   * What stands under the name, such as a `ShortMatch` with its day, `seizoen 1999/00` as a
   * link or the years of a career. Leave it out when the name says enough.
   */
  detail?: ReactNode
  key: string
  /** The name, such as a `PlayerName`, or a link to the player. */
  name: ReactNode
}

/**
 * A record as one pair of a `stacked` DescriptionList: its name, then the figure with its word
 * and directly under it a list of those who hold it, with a line between two of them. It only
 * works inside a DescriptionList, so it is written as DescriptionList.Record.
 */
const Record = ({ figure, figureSpoken, holders, term, word, ...props }: DescriptionListRecordProps) => (
  <Item {...props} term={term}>
    <div className="hf-description-list-figure">
      <span className="hf-description-list-figure-number">
        {figureSpoken === undefined ? (
          figure
        ) : (
          <>
            <span aria-hidden="true">{figure}</span>
            <span className="hf-visually-hidden">{figureSpoken}</span>
          </>
        )}
      </span>{' '}
      {word === undefined ? null : <span className="hf-meta">{word}</span>}
    </div>
    <ul className="hf-description-list-holders" role="list">
      {holders.map((holder) => (
        <li key={holder.key}>
          <div>{holder.name}</div>
          {holder.detail === undefined ? null : (
            <div className="hf-description-list-holder-detail">{holder.detail}</div>
          )}
        </li>
      ))}
    </ul>
  </Item>
)

Record.displayName = 'DescriptionList.Record'

/**
 * A few short facts as pairs of a term and a description: a `dl` of DescriptionList.Item
 * elements, or DescriptionList.Record elements in a `stacked` one. The term is small, quiet and
 * a step heavier, and says only what the answer is about. Data such as a figure, a date or a
 * player belongs in the description, which has the weight of running text. The pairs stand next
 * to each other as far as they fit and wrap where they do not.
 * It does not know where it stands: the head of a match and a card with figures both use it.
 * description-list.css gives it its look.
 */
export const DescriptionList = ({ aligned, className, short, stacked, ...props }: DescriptionListProps) => (
  <dl
    {...props}
    className={classNames(
      'hf-description-list',
      !stacked && short && 'hf-description-list-short',
      stacked && 'hf-description-list-stacked',
      stacked && (aligned ? 'hf-description-list-aligned' : 'hf-description-list-sections'),
      className,
    )}
  />
)

DescriptionList.Item = Item
DescriptionList.Record = Record
