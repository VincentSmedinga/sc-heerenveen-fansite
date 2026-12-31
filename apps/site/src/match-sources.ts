import type { PublicMatch } from '@fansite/db/queries'

import { centenaryBookName } from './centenary-book-credit'

/**
 * Where the matches on a page or a card come from: Wikipedia, the archive of the Fansite
 * (1990 to 2007), the centenary book, or more than one. The credit names exactly these
 * (principle 4 of the Redactie).
 */
export type MatchSource = { archive: boolean; book: boolean; wikipedia: boolean }

/** What a match says about where it comes from. */
export type SourcedMatch = Partial<Pick<PublicMatch, 'previousSources'>> & Pick<PublicMatch, 'dataSource'>

/** The source of a page before it has any match, and of the pages from Wikipedia alone. */
export const wikipediaSource: MatchSource = { archive: false, book: false, wikipedia: true }

/**
 * The source of the page of a season: that of its matches, and Wikipedia as well when the page
 * has pages of Wikipedia (`pages`), such as for the table. A season that is not found is
 * Wikipedia, which is what the pages said before there was an archive.
 */
export function seasonSourceOf(
  data: undefined | { matches: readonly SourcedMatch[]; pages: readonly unknown[] },
): MatchSource {
  if (data === undefined) {
    return wikipediaSource
  }

  const source = sourceOf(data.matches)

  return data.pages.length > 0 ? { ...source, wikipedia: true } : source
}

/**
 * The source as a sentence names it, such as in the description of a page. The book is named
 * only when there is no other source: the fold "Bronnen" of the page names it.
 */
export function sourceName({ archive, book, wikipedia }: MatchSource) {
  const names = [...(wikipedia ? ['de Nederlandse Wikipedia'] : []), ...(archive ? ['de sc Heerenveen Fansite'] : [])]

  return names.length === 0 && book ? `het ${centenaryBookName}` : names.join(' en ')
}

/**
 * The sources of the matches given. A match of the centenary book has the book and what it
 * came from before (`previousSources`), and one the book added has the book alone. A list
 * without a source of these three, such as an empty one, is Wikipedia, which is what a page
 * shows before it has anything. The editors are not here: their sentence follows
 * `editorEntered`.
 */
export function sourceOf(matches: readonly SourcedMatch[]): MatchSource {
  const from = (source: 'oude-fansite' | 'wikipedia') =>
    matches.some((match) => match.dataSource === source || match.previousSources?.includes(source) === true)
  const archive = from('oude-fansite')
  const book = matches.some((match) => match.dataSource === 'jubileumboek')

  return { archive, book, wikipedia: from('wikipedia') || (!archive && !book) }
}
