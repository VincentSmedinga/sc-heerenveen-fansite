import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { withoutIcons } from '#src/without-icons'

import type { HighestGradeRow } from './highest-grades'

import { HighestGradesCard } from './HighestGradesCard'

const row: HighestGradeRow = {
  average: 9.21,
  clubSlug: 'vfb-stuttgart',
  competition: 'UEFA Cup',
  count: 24,
  extraTime: false,
  goalsAgainst: 0,
  goalsFor: 1,
  home: false,
  href: '/wedstrijden/2004-05/2004-11-25-vfb-stuttgart',
  matchDate: '2004-11-25',
  name: 'Testspeler',
  neutral: false,
  opponent: 'VfB Stuttgart',
  penaltiesAgainst: null,
  penaltiesFor: null,
  place: 1,
  playerId: 1,
  playerName: { href: '/spelers/testspeler', surname: 'Testspeler' },
  round: 'Wedstrijd 3',
  season: '2004/05',
}

const render = (rows: readonly HighestGradeRow[]) =>
  withoutIcons(renderToStaticMarkup(<HighestGradesCard rows={rows} />))

/** The words of the markup, as they would be read. */
const words = (html: string) => html.replaceAll(/<[^>]*>/g, '')

describe('the card "Hoogste cijfers"', () => {
  it('has a table with a caption, the place, the player with the match below the name and the average', () => {
    const html = render([row])

    expect(html).toContain('De hoogste gemiddelde cijfers van één wedstrijd</caption>')
    expect(html).toContain('>9,2</td>')
    expect(html).toContain('href="/spelers/testspeler"')
    expect(html.indexOf('Testspeler')).toBeLessThan(html.indexOf('VfB Stuttgart'))
    expect(html).not.toContain('<button')
  })

  it('names the match in its link, with the day, and puts the home club first', () => {
    const html = render([row])
    const link = /<a[^>]*href="\/wedstrijden\/[^"]*"[^>]*>(.*?)<\/a>/s.exec(html)?.[1]

    expect(words(link ?? '')).toContain('VfB Stuttgart')
    expect(words(link ?? '')).toContain('uit')
    expect(words(link ?? '')).toContain('0–1')
    expect(words(link ?? '')).toContain('25 nov 2004')
    // The day is seen after the match, in one piece (#2722).
    expect(html).toContain(
      '<time aria-hidden="true" dateTime="2004-11-25" style="white-space:nowrap">25 nov 2004</time>',
    )
    expect(html.indexOf('<time')).toBeGreaterThan(html.indexOf('0–1'))
  })

  it('shows the match without a link when it has no page', () => {
    const html = render([{ ...row, href: undefined }])

    expect(html).not.toContain('href="/wedstrijden/')
    expect(words(html)).toContain('VfB Stuttgart')
    // Without a link there is no name that has the day, so a screen reader hears it here.
    expect(html).toContain('<time dateTime="2004-11-25"')
  })

  it('keeps the link, with the day, for a match without a score', () => {
    const html = render([{ ...row, goalsAgainst: null, goalsFor: null }])

    expect(words(/<a[^>]*href="\/wedstrijden\/[^"]*"[^>]*>(.*?)<\/a>/s.exec(html)?.[1] ?? '')).toBe(
      'Uit tegen VfB Stuttgart, 25 nov 2004',
    )
  })

  it('says from how many ratings someone counts, and whose the old ratings are', () => {
    expect(words(render([row]))).toContain(
      'Iemand telt mee vanaf 5 cijfers. Tot 2006/07: cijfers van bezoekers van de Fansite.',
    )
  })

  it('is not there without a grade that counts', () => {
    expect(render([])).toBe('')
  })
})
