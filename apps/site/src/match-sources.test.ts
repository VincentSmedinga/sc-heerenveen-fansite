import { describe, expect, it } from 'vitest'

import { seasonSourceOf, sourceName, sourceOf, wikipediaSource } from './match-sources'

const wikipedia = { dataSource: 'wikipedia' } as const
const archive = { dataSource: 'oude-fansite' } as const
const book = (previousSources: ('oude-fansite' | 'redactie' | 'wikipedia')[]) => ({
  dataSource: 'jubileumboek' as const,
  previousSources,
})

const archiveOnly = { archive: true, book: false, wikipedia: false }
const bookOnly = { archive: false, book: true, wikipedia: false }
const both = { archive: true, book: false, wikipedia: true }

describe('sourceOf', () => {
  it('is Wikipedia for matches from Wikipedia, and for no match at all', () => {
    expect(sourceOf([wikipedia, wikipedia])).toEqual(wikipediaSource)
    expect(sourceOf([])).toEqual(wikipediaSource)
    expect(sourceOf([{ dataSource: 'redactie' }])).toEqual(wikipediaSource)
  })

  it('is the archive when every match comes from the old fansite', () => {
    expect(sourceOf([archive, archive])).toEqual(archiveOnly)
  })

  it('is the book alone for a match the book added', () => {
    expect(sourceOf([book([])])).toEqual(bookOnly)
    expect(sourceOf([{ dataSource: 'jubileumboek', previousSources: null }])).toEqual(bookOnly)
    expect(sourceOf([{ dataSource: 'jubileumboek' }])).toEqual(bookOnly)
  })

  it('adds what a match of the book came from before, and not by its year', () => {
    expect(sourceOf([book(['oude-fansite'])])).toEqual({ archive: true, book: true, wikipedia: false })
    expect(sourceOf([book(['wikipedia'])])).toEqual({ archive: false, book: true, wikipedia: true })
    expect(sourceOf([book(['redactie'])])).toEqual(bookOnly)
    expect(sourceOf([book(['wikipedia', 'oude-fansite'])])).toEqual({ archive: true, book: true, wikipedia: true })
  })

  it('takes the sources of all matches together', () => {
    expect(sourceOf([book(['oude-fansite']), wikipedia])).toEqual({ archive: true, book: true, wikipedia: true })
  })

  it('is both when the matches come from both', () => {
    expect(sourceOf([archive, wikipedia])).toEqual(both)
  })
})

describe('seasonSourceOf', () => {
  it('is Wikipedia when a season is not found, as before there was an archive', () => {
    expect(seasonSourceOf(undefined)).toEqual(wikipediaSource)
  })

  it('adds Wikipedia to a season of old matches that has a page of Wikipedia, for the table', () => {
    expect(seasonSourceOf({ matches: [archive], pages: [] })).toEqual(archiveOnly)
    expect(seasonSourceOf({ matches: [archive], pages: [{}] })).toEqual(both)
    expect(seasonSourceOf({ matches: [wikipedia], pages: [] })).toEqual(wikipediaSource)
    expect(seasonSourceOf({ matches: [book([])], pages: [{}] })).toEqual({ ...bookOnly, wikipedia: true })
  })
})

describe('sourceName', () => {
  it('names the source in a sentence', () => {
    expect(sourceName(wikipediaSource)).toBe('de Nederlandse Wikipedia')
    expect(sourceName(archiveOnly)).toBe('de sc Heerenveen Fansite')
    expect(sourceName(both)).toBe('de Nederlandse Wikipedia en de sc Heerenveen Fansite')
  })

  it('names the book only when there is no other source', () => {
    expect(sourceName(bookOnly)).toBe('het jubileumboek 100 jaar vv & sc Heerenveen (2020)')
    expect(sourceName({ ...both, book: true })).toBe('de Nederlandse Wikipedia en de sc Heerenveen Fansite')
  })
})
