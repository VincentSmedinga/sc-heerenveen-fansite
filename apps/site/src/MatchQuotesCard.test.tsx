import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { subjects } from './contact-message'
import { type MatchQuotes, MatchQuotesCard, removeQuoteHref } from './MatchQuotesCard'
import { withoutIcons } from './without-icons'

const data: MatchQuotes = {
  quotes: [
    { screenName: 'Zuidtribune', text: 'Wat een tweede helft!', url: 'https://forum.heerenveen.org/d/1/p1' },
    { screenName: 'Thialfjochie', text: 'Goeie start […] niet verwacht.', url: 'https://forum.heerenveen.org/d/1/p2' },
  ],
  thread: 'https://forum.heerenveen.org/d/1',
}

const html = (props: Partial<Parameters<typeof MatchQuotesCard>[0]> = {}) =>
  withoutIcons(renderToStaticMarkup(<MatchQuotesCard data={data} {...props} />))

describe('the link to have a quote taken away', () => {
  it('chooses a subject that the contact form has, and no other', () => {
    const subject = new URL(removeQuoteHref, 'https://example.test').searchParams.get('onderwerp')

    expect(new URL(removeQuoteHref, 'https://example.test').pathname).toBe('/contact')
    expect(subjects.map(({ value }) => value)).toContain(subject)
    expect(subjects.find(({ value }) => value === subject)?.label).toBe('Een bericht laten verwijderen')
  })
})

describe('MatchQuotesCard', () => {
  it('names the card after its heading, a level 2 with an anchor on the page', () => {
    const markup = html()

    expect(markup).toMatch(/<section[^>]*aria-labelledby="citaten"|<div[^>]*aria-labelledby="citaten"/)
    expect(markup).toMatch(/<h2[^>]*id="citaten"/)
    expect(markup).toContain('Wat fans ervan vonden')
  })

  it('has a heading one level lower and without an anchor in a preview', () => {
    const markup = html({ preview: true })

    expect(markup).toMatch(/<h3[^>]*id="voorbeeld-citaten"/)
    expect(markup).not.toContain('id="citaten"')
    expect(markup).not.toContain('href="#citaten"')
  })

  it('puts the quotes in a list with one item each, in the order given', () => {
    const markup = html()

    expect(markup.match(/<li/g)).toHaveLength(2)
    expect(markup.indexOf('Zuidtribune')).toBeLessThan(markup.indexOf('Thialfjochie'))
    expect(markup).toContain('role="list"')
  })

  it('has the link to the thread only when there is one', () => {
    expect(html()).toContain('Lees de hele draad op het forum')
    expect(html({ data: { ...data, thread: null } })).not.toContain('Lees de hele draad')
  })

  it('always says how to have a quote taken away', () => {
    const markup = html({ data: { ...data, thread: null } })

    expect(markup).toContain(`<a href="${removeQuoteHref}">het contactformulier</a>`)
  })

  it('says it before the link to the thread, so nothing stands after a link (#2950)', () => {
    const markup = html()

    expect(markup.indexOf('het contactformulier')).toBeLessThan(markup.indexOf('Lees de hele draad'))
  })
})
