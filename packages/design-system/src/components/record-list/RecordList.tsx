import type { ComponentPropsWithoutRef, ReactNode } from 'react'

import { classNames } from '../classNames'

/** One record: its name, the large figure with the word under it, and who holds it. */
export type ListedRecord = {
  /** The figure as it is shown, such as `31` or `1’`. */
  figure: string
  /** What a screen reader hears in place of the figure, such as `minuut 1` for `1’`. */
  figureSpoken?: string
  holders: readonly RecordHolder[]
  key: string
  /** The name of the record, such as `Meeste doelpunten in één wedstrijd`. */
  name: string
  /** What the figure counts, such as `doelpunten`. */
  word?: string
}

/** One of those who hold a record: the name, and quiet words after it that say when. */
export type RecordHolder = {
  /** The quiet words after the name, such as a match with its day or `seizoen 1999/00`. */
  detail: ReactNode
  key: string
  /** The name, such as a `PlayerName`. */
  name: ReactNode
}

export type RecordListProps = Omit<ComponentPropsWithoutRef<'dl'>, 'children'> & {
  records: readonly ListedRecord[]
}

/**
 * The records of a card: for each one its name, then on the left the figure in large letters
 * with its word, and on the right a list of those who hold it, one line each. It is a `dl`, so
 * a screen reader hears the name of the record, then the figure and then the holders. In a
 * narrow place the figure stands above the holders, with its word beside it. record-list.css
 * sets the look, row-lines.css the lines between the records.
 */
export const RecordList = ({ className, records, ...props }: RecordListProps) => (
  <dl {...props} className={classNames('hf-record-list', className)}>
    {records.map(({ figure, figureSpoken, holders, key, name, word }) => (
      <div key={key}>
        <dt className="hf-meta">{name}</dt>
        <dd>
          <div className="hf-record-list-figure">
            <span className="hf-record-list-number">
              {figureSpoken === undefined ? (
                figure
              ) : (
                <>
                  <span aria-hidden="true">{figure}</span>
                  <span className="hf-visually-hidden">{figureSpoken}</span>
                </>
              )}
            </span>{' '}
            {word === undefined ? null : <span className="hf-meta hf-record-list-word">{word}</span>}
          </div>
          <ul role="list">
            {holders.map((holder) => (
              <li key={holder.key}>
                {holder.name} <span className="hf-record-list-detail">{holder.detail}</span>
              </li>
            ))}
          </ul>
        </dd>
      </div>
    ))}
  </dl>
)
