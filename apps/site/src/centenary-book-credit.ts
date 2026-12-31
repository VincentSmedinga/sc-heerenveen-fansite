import { centenaryBookRecordSource } from '@fansite/db/schema'
import { createElement, Fragment, type ReactElement } from 'react'

// The words of the credit of the centenary book, in this one place. Its data is not under the
// licence of our own data, and the credit says so wherever it names the book.

/** The book as a sentence names it. */
export const centenaryBookName = `jubileumboek ${centenaryBookRecordSource}`

/** The sentences of the fold "Bronnen" about the book. */
export const centenaryBookSentence = `Gegevens aangevuld en verbeterd vanuit het ${centenaryBookName}. Die gegevens vallen niet onder CC BY-SA 4.0.`

/** The end of the card about the licence on Onze bronnen: what is not under it. */
export const notUnderLicence = (book: boolean) =>
  book
    ? 'De gegevens uit het jubileumboek en van TheStatsAPI vallen daar niet onder.'
    : 'De gegevens van TheStatsAPI vallen daar niet onder.'

/**
 * A sentence of the fold. It is narrower than `ReactNode`, which is too wide for TypeScript to
 * check against the props of `SourcesDisclosure` in a spread.
 */
export type OtherSource = ReactElement | string

/**
 * The props of `SourcesDisclosure` for the sources after Wikipedia and the Fansite: those of
 * TheStatsAPI (`statsApi`) or another sentence (`other`), with the sentences of the book in
 * front when the matches on the page have it.
 */
export function creditSourceProps(
  book: boolean,
  statsApi: { data?: string; otherSource?: string },
  other?: OtherSource,
): { data?: string; otherSource?: OtherSource } {
  const second = statsApi.otherSource ?? other

  if (!book) {
    return second === undefined ? statsApi : { ...statsApi, otherSource: second }
  }

  return {
    ...statsApi,
    // No JSX: the command of the introductions loads this module with plain Node.
    otherSource:
      second === undefined ? centenaryBookSentence : createElement(Fragment, null, centenaryBookSentence, ' ', second),
  }
}
