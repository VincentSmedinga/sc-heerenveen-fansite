import type { PublicWikipediaPage } from '@fansite/db/queries'
import type { PreviousMatchSource } from '@fansite/db/schema'
import type { ReactElement } from 'react'

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { centenaryBookSentence } from './centenary-book-credit'
import { type SourcedMatch, sourceOf } from './match-sources'
import { SourceCredit } from './MatchViews'
import { OpponentsCredit } from './OpponentViews'

// Every match is made up.

const page: PublicWikipediaPage = {
  kind: 'standings',
  language: 'nl',
  readAt: new Date('2026-11-01T12:00:00Z'),
  title: 'Eredivisie 1996/97',
}

/** A match of the centenary book that came from these sources, or one the book added. */
const book = (...previous: PreviousMatchSource[]) => ({
  dataSource: 'jubileumboek' as const,
  editorEntered: previous.includes('redactie'),
  previousSources: previous.length === 0 ? null : previous,
})

type Shown = SourcedMatch & { editorEntered: boolean }

/** The words of the fold as the pages of a match and of a season build it from its matches. */
function fold(matches: readonly Shown[], props: { fromStatsApi?: boolean } = {}) {
  return textOf(
    <SourceCredit
      edited={matches.some((match) => match.editorEntered)}
      pages={[page]}
      season="1996/97"
      source={sourceOf(matches)}
      {...props}
    />,
  )
}

const textOf = (element: ReactElement) =>
  renderToStaticMarkup(element)
    .replaceAll(/<[^>]*>/g, '')
    .replaceAll('&amp;', '&')

const sentences = {
  archive: 'Oudere wedstrijden komen van de sc Heerenveen Fansite.',
  book: 'Gegevens aangevuld en verbeterd vanuit het jubileumboek 100 jaar vv & sc Heerenveen (2020). Die gegevens vallen niet onder CC BY-SA 4.0.',
  editors: 'Enkele gegevens heeft onze redactie zelf ingevuld of aangepast.',
  statsApi: 'Opstellingen, wissels, kaarten en assists komen deels van TheStatsAPI.',
  wikipedia: 'Onze wedstrijdgegevens zijn ook CC BY-SA 4.0.',
}

/** Which of the sentences about the sources of the matches the fold has, each at most once. */
function namedIn(text: string) {
  const names = ['archive', 'book', 'editors'] as const

  for (const name of names) {
    expect(text.split(sentences[name]).length).toBeLessThan(3)
  }

  return names.filter((name) => text.includes(sentences[name]))
}

describe('the credit of the centenary book', () => {
  it.each<[string, PreviousMatchSource[], string[]]>([
    ['the archive', ['oude-fansite'], ['archive', 'book']],
    ['Wikipedia', ['wikipedia'], ['book']],
    ['the editors', ['redactie'], ['book', 'editors']],
    ['Wikipedia and the editors', ['wikipedia', 'redactie'], ['book', 'editors']],
    ['the archive and Wikipedia', ['wikipedia', 'oude-fansite'], ['archive', 'book']],
    ['nothing: the book added it', [], ['book']],
  ])('names the book and no other source for a match that came from %s', (_, previous, expected) => {
    expect(namedIn(fold([book(...previous)]))).toEqual(expected)
  })

  it('names the archive, Wikipedia and the editors of a season whose matches the book all changed', () => {
    const text = fold([book('oude-fansite'), book('wikipedia'), book('redactie')])

    expect(namedIn(text)).toEqual(['archive', 'book', 'editors'])
    expect(text).toContain('Wikipedia, licentie CC BY-SA 4.0.')
  })

  it('does not name the Fansite for a season with matches of Wikipedia alone, whatever its year', () => {
    expect(namedIn(fold([book('wikipedia'), book('wikipedia')]))).toEqual(['book'])
  })

  it('puts the sentences in this order, each once', () => {
    const text = fold([book('oude-fansite', 'redactie')], { fromStatsApi: true })
    const order = [sentences.wikipedia.replace('wedstrijdgegevens', 'uitslagen en doelpunten')]
    order.push(sentences.archive, sentences.book, sentences.statsApi, sentences.editors)

    expect(order.map((sentence) => text.split(sentence).length - 1)).toEqual([1, 1, 1, 1, 1])
    expect(order.map((sentence) => text.indexOf(sentence))).toEqual(
      order.map((sentence) => text.indexOf(sentence)).toSorted((a, b) => a - b),
    )
  })

  it('says nothing of the book without a match of it', () => {
    expect(fold([{ dataSource: 'oude-fansite', editorEntered: false }])).not.toContain('jubileumboek')
    expect(fold([])).not.toContain('jubileumboek')
  })

  it('says nothing of the book under a table of final standings, which names Wikipedia alone', () => {
    const credit = textOf(
      <OpponentsCredit edited={false} pages={[{ ...page, season: '1996/97' }]} seasons={['1996/97']} />,
    )

    expect(credit).toContain('Wikipedia')
    expect(credit).not.toContain('jubileumboek')
  })

  it('is in the fold of a page that counts across seasons', () => {
    const credit = textOf(
      <OpponentsCredit
        edited={false}
        pages={[{ ...page, season: '1996/97' }]}
        seasons={['1996/97']}
        source={sourceOf([book('oude-fansite')])}
      />,
    )

    expect(namedIn(credit)).toEqual(['archive', 'book'])
  })

  it('has no word about permission', () => {
    expect(centenaryBookSentence).not.toMatch(/toestemming|uitgever|rechten|met dank/iu)
  })
})
